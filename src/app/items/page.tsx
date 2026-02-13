'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

interface Category { id: number; name: string; }
interface Location { id: number; name: string; }
interface Item {
    id: number; code: string; barcode: string; name: string;
    category_id: number; location_id: number;
    category_name: string; location_name: string;
    quantity: number; unit: string; condition: string;
    purchase_price: number; purchase_date: string;
    description: string;
}

const conditionLabels: Record<string, string> = {
    baik: 'Baik', rusak_ringan: 'Rusak Ringan',
    rusak_berat: 'Rusak Berat', dalam_perbaikan: 'Dalam Perbaikan',
};

const emptyItem = {
    code: '', barcode: '', name: '', category_id: 0, location_id: 0,
    quantity: 0, unit: 'unit', condition: 'baik',
    purchase_price: 0, purchase_date: '', description: '',
};



export default function ItemsPage() {
    const { formatCurrency, formatDate, getSetting } = useSettings();
    const [items, setItems] = useState<Item[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterCat, setFilterCat] = useState('');
    const [filterLoc, setFilterLoc] = useState('');
    const [filterCond, setFilterCond] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Item | null>(null);
    const [form, setForm] = useState(emptyItem);
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

    const showToast = (msg: string, type: string) => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchItems = useCallback(() => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (filterCat) params.set('category', filterCat);
        if (filterLoc) params.set('location', filterLoc);
        if (filterCond) params.set('condition', filterCond);
        fetch(`/api/items?${params}`)
            .then(r => r.json())
            .then(d => { setItems(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, [search, filterCat, filterLoc, filterCond]);

    useEffect(() => {
        fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => { });
        fetch('/api/locations').then(r => r.json()).then(setLocations).catch(() => { });
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchItems, 300);
        return () => clearTimeout(t);
    }, [fetchItems]);

    const openAdd = () => {
        setEditing(null);
        setForm({ ...emptyItem, unit: getSetting('default_unit', 'unit') });
        setModalOpen(true);
    };

    const handleCategoryChange = async (categoryId: number) => {
        setForm(prev => ({ ...prev, category_id: categoryId }));
        if (categoryId && !editing) {
            try {
                const res = await fetch(`/api/items/next-code?category_id=${categoryId}`);
                const data = await res.json();
                if (res.ok) {
                    setForm(prev => ({ ...prev, category_id: categoryId, code: data.code }));
                }
            } catch { /* ignore */ }
        }
    };

    const openEdit = (item: Item) => {
        setEditing(item);
        setForm({
            code: item.code, barcode: item.barcode || '', name: item.name,
            category_id: item.category_id, location_id: item.location_id,
            quantity: item.quantity, unit: item.unit, condition: item.condition,
            purchase_price: item.purchase_price,
            purchase_date: item.purchase_date ? item.purchase_date.split('T')[0] : '',
            description: item.description || '',
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const url = editing ? `/api/items/${editing.id}` : '/api/items';
            const method = editing ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Gagal menyimpan');
            showToast(editing ? 'Barang berhasil diperbarui' : 'Barang berhasil ditambahkan', 'success');
            setModalOpen(false);
            fetchItems();
        } catch (err: unknown) {
            showToast((err as Error).message, 'error');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus barang ini?')) return;
        try {
            await fetch(`/api/items/${id}`, { method: 'DELETE' });
            showToast('Barang berhasil dihapus', 'success');
            fetchItems();
        } catch {
            showToast('Gagal menghapus barang', 'error');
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
                        <h2>Manajemen Barang</h2>
                        <p>Kelola data barang inventory perbankan</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={18} /> Tambah Barang
                    </button>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
                <div className="filter-bar">
                    <div className="search-bar">
                        <Search size={16} className="search-bar-icon" />
                        <input
                            placeholder="Cari barang..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <select className="form-select" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                        <option value="">Semua Kategori</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select className="form-select" value={filterLoc} onChange={e => setFilterLoc(e.target.value)}>
                        <option value="">Semua Lokasi</option>
                        {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                    <select className="form-select" value={filterCond} onChange={e => setFilterCond(e.target.value)}>
                        <option value="">Semua Kondisi</option>
                        {Object.entries(conditionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
                                    <th>Kode</th>
                                    <th>Nama Barang</th>
                                    <th>Kategori</th>
                                    <th>Lokasi</th>
                                    <th>Qty</th>
                                    <th>Satuan</th>
                                    <th>Kondisi</th>
                                    <th>Harga</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 ? (
                                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data barang</td></tr>
                                ) : (
                                    items.map(item => (
                                        <tr key={item.id}>
                                            <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{item.code}</td>
                                            <td style={{ color: 'var(--text-primary)' }}>{item.name}</td>
                                            <td>{item.category_name || '-'}</td>
                                            <td>{item.location_name || '-'}</td>
                                            <td style={{ fontWeight: 600 }}>{item.quantity}</td>
                                            <td>{item.unit}</td>
                                            <td><span className={`badge badge-${item.condition}`}>{conditionLabels[item.condition]}</span></td>
                                            <td className="currency">{formatCurrency(item.purchase_price)}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <button className="btn-icon edit" onClick={() => openEdit(item)}><Pencil size={15} /></button>
                                                    <button className="btn-icon delete" onClick={() => handleDelete(item.id)}><Trash2 size={15} /></button>
                                                </div>
                                            </td>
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
                            <span className="modal-title">{editing ? 'Edit Barang' : 'Tambah Barang Baru'}</span>
                            <button className="modal-close" onClick={() => setModalOpen(false)}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Kategori *</label>
                                        <select className="form-select" value={form.category_id} onChange={e => handleCategoryChange(parseInt(e.target.value))}>
                                            <option value={0}>Pilih Kategori</option>
                                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Kode Barang *</label>
                                        <input className="form-input" required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Pilih kategori dulu" readOnly={!editing} style={!editing ? { opacity: 0.8, cursor: 'default' } : {}} />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Barcode</label>
                                        <input className="form-input" value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} placeholder="Scan atau ketik barcode" style={{ fontFamily: 'monospace' }} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Nama Barang *</label>
                                        <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama barang" />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Lokasi</label>
                                        <select className="form-select" value={form.location_id} onChange={e => setForm({ ...form, location_id: parseInt(e.target.value) })}>
                                            <option value={0}>Pilih Lokasi</option>
                                            {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Kuantitas</label>
                                        <input className="form-input" type="number" min={0} value={form.quantity} onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Satuan</label>
                                        <input className="form-input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="unit" />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Kondisi</label>
                                        <select className="form-select" value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })}>
                                            {Object.entries(conditionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Harga Beli</label>
                                        <input className="form-input" type="number" min={0} value={form.purchase_price} onChange={e => setForm({ ...form, purchase_price: parseFloat(e.target.value) || 0 })} />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Tanggal Pembelian</label>
                                    <input className="form-input" type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Deskripsi</label>
                                    <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi barang..."></textarea>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Batal</button>
                                <button type="submit" className="btn btn-primary">{editing ? 'Perbarui' : 'Simpan'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
