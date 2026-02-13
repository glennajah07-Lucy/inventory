'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, PackagePlus, ArrowLeft, Check } from 'lucide-react';

interface Category { id: number; name: string; }
interface Location { id: number; name: string; }

const conditionLabels: Record<string, string> = {
    baik: 'Baik',
    rusak_ringan: 'Rusak Ringan',
    rusak_berat: 'Rusak Berat',
    dalam_perbaikan: 'Dalam Perbaikan',
};

const emptyItem = {
    code: '', name: '', category_id: 0, location_id: 0,
    quantity: 0, unit: 'unit', condition: 'baik',
    purchase_price: 0, purchase_date: '', description: '',
};

export default function InputBarangPage() {
    const router = useRouter();
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [form, setForm] = useState(emptyItem);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
    const [successCount, setSuccessCount] = useState(0);

    const showToast = (msg: string, type: string) => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => { });
        fetch('/api/locations').then(r => r.json()).then(setLocations).catch(() => { });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch('/api/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Gagal menyimpan barang');
            setSuccessCount(prev => prev + 1);
            showToast(`✅ Barang "${form.name}" berhasil disimpan!`, 'success');
            setForm(emptyItem);
        } catch (err: unknown) {
            showToast((err as Error).message, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveAndNew = async (e: React.FormEvent) => {
        await handleSubmit(e);
    };

    const handleSaveAndClose = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch('/api/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Gagal menyimpan barang');
            router.push('/items');
        } catch (err: unknown) {
            showToast((err as Error).message, 'error');
            setSubmitting(false);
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <button className="btn-icon" onClick={() => router.push('/items')} title="Kembali ke daftar barang">
                            <ArrowLeft size={18} />
                        </button>
                        <div>
                            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <PackagePlus size={28} style={{ color: 'var(--accent-blue)' }} />
                                Input Barang Baru
                            </h2>
                            <p>Tambahkan barang baru ke dalam inventory</p>
                        </div>
                    </div>
                    {successCount > 0 && (
                        <div className="badge badge-baik" style={{ fontSize: 14, padding: '8px 16px' }}>
                            <Check size={16} /> {successCount} barang ditambahkan
                        </div>
                    )}
                </div>
            </div>

            <div className="card">
                <form onSubmit={handleSaveAndNew}>
                    {/* Informasi Dasar */}
                    <div className="card-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16, marginBottom: 24 }}>
                        <span className="card-title" style={{ color: 'var(--accent-blue)' }}>📋 Informasi Dasar</span>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Kode Barang *</label>
                            <input
                                className="form-input"
                                required
                                value={form.code}
                                onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                                placeholder="Contoh: ELK-004"
                                style={{ fontWeight: 600, letterSpacing: '0.5px' }}
                            />
                            <small style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4, display: 'block' }}>
                                Kode unik untuk identifikasi barang
                            </small>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Nama Barang *</label>
                            <input
                                className="form-input"
                                required
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                placeholder="Masukkan nama barang"
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Kategori</label>
                            <select
                                className="form-select"
                                value={form.category_id}
                                onChange={e => setForm({ ...form, category_id: parseInt(e.target.value) })}
                            >
                                <option value={0}>-- Pilih Kategori --</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Lokasi / Cabang</label>
                            <select
                                className="form-select"
                                value={form.location_id}
                                onChange={e => setForm({ ...form, location_id: parseInt(e.target.value) })}
                            >
                                <option value={0}>-- Pilih Lokasi --</option>
                                {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Detail Barang */}
                    <div className="card-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16, marginBottom: 24, marginTop: 12 }}>
                        <span className="card-title" style={{ color: 'var(--accent-green)' }}>📦 Detail Barang</span>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Kuantitas *</label>
                            <input
                                className="form-input"
                                type="number"
                                min={0}
                                required
                                value={form.quantity}
                                onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })}
                                placeholder="0"
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Satuan</label>
                            <select
                                className="form-select"
                                value={form.unit}
                                onChange={e => setForm({ ...form, unit: e.target.value })}
                            >
                                <option value="unit">Unit</option>
                                <option value="set">Set</option>
                                <option value="rim">Rim</option>
                                <option value="cartridge">Cartridge</option>
                                <option value="buah">Buah</option>
                                <option value="lembar">Lembar</option>
                                <option value="roll">Roll</option>
                                <option value="box">Box</option>
                                <option value="pcs">Pcs</option>
                                <option value="lusin">Lusin</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Kondisi</label>
                            <select
                                className="form-select"
                                value={form.condition}
                                onChange={e => setForm({ ...form, condition: e.target.value })}
                            >
                                {Object.entries(conditionLabels).map(([k, v]) => (
                                    <option key={k} value={k}>{v}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Tanggal Pembelian</label>
                            <input
                                className="form-input"
                                type="date"
                                value={form.purchase_date}
                                onChange={e => setForm({ ...form, purchase_date: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Harga & Deskripsi */}
                    <div className="card-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16, marginBottom: 24, marginTop: 12 }}>
                        <span className="card-title" style={{ color: 'var(--accent-purple)' }}>💰 Harga & Keterangan</span>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Harga Beli (Rp)</label>
                        <input
                            className="form-input"
                            type="number"
                            min={0}
                            value={form.purchase_price}
                            onChange={e => setForm({ ...form, purchase_price: parseFloat(e.target.value) || 0 })}
                            placeholder="0"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                        />
                        {form.purchase_price > 0 && (
                            <small style={{ color: 'var(--accent-green)', fontSize: 12, marginTop: 4, display: 'block' }}>
                                Total: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(form.purchase_price * form.quantity)}
                                {' '}({form.quantity} × {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(form.purchase_price)})
                            </small>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Deskripsi / Keterangan</label>
                        <textarea
                            className="form-textarea"
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                            placeholder="Deskripsi atau keterangan tambahan tentang barang ini..."
                            rows={4}
                        ></textarea>
                    </div>

                    {/* Preview */}
                    {form.name && (
                        <div style={{
                            background: 'var(--bg-glass)',
                            border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-md)',
                            padding: 20,
                            marginBottom: 24,
                            marginTop: 8,
                        }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
                                Preview Barang
                            </div>
                            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                                <div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kode</div>
                                    <div style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{form.code || '-'}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nama</div>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{form.name}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Qty</div>
                                    <div style={{ fontWeight: 700 }}>{form.quantity} {form.unit}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kondisi</div>
                                    <span className={`badge badge-${form.condition}`}>{conditionLabels[form.condition]}</span>
                                </div>
                                {form.purchase_price > 0 && (
                                    <div>
                                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Harga</div>
                                        <div className="currency" style={{ fontWeight: 600 }}>
                                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(form.purchase_price)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div style={{
                        display: 'flex',
                        gap: 12,
                        justifyContent: 'flex-end',
                        paddingTop: 20,
                        borderTop: '1px solid var(--border-color)',
                    }}>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setForm(emptyItem)}
                            disabled={submitting}
                        >
                            Reset Form
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleSaveAndClose}
                            disabled={submitting}
                            style={{ borderColor: 'rgba(16, 185, 129, 0.3)', color: 'var(--accent-green)' }}
                        >
                            <Save size={16} /> Simpan & Tutup
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting}
                        >
                            <PackagePlus size={16} /> {submitting ? 'Menyimpan...' : 'Simpan & Input Lagi'}
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
