'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

interface Location {
    id: number;
    name: string;
    address: string;
    type: string;
    phone: string;
    created_at: string;
}

const typeLabels: Record<string, string> = {
    kantor_pusat: 'Kantor Pusat',
    kantor_cabang: 'Kantor Cabang',
    kantor_kas: 'Kantor Kas',
    atm: 'ATM',
};

export default function LocationsPage() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Location | null>(null);
    const [form, setForm] = useState({ name: '', address: '', type: 'kantor_cabang', phone: '' });
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

    const showToast = (msg: string, type: string) => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchLocations = useCallback(() => {
        fetch('/api/locations')
            .then(r => r.json())
            .then(d => { setLocations(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => { fetchLocations(); }, [fetchLocations]);

    const openAdd = () => {
        setEditing(null);
        setForm({ name: '', address: '', type: 'kantor_cabang', phone: '' });
        setModalOpen(true);
    };

    const openEdit = (loc: Location) => {
        setEditing(loc);
        setForm({ name: loc.name, address: loc.address || '', type: loc.type, phone: loc.phone || '' });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const url = editing ? `/api/locations/${editing.id}` : '/api/locations';
            const method = editing ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            if (!res.ok) throw new Error('Gagal menyimpan');
            showToast(editing ? 'Lokasi berhasil diperbarui' : 'Lokasi berhasil ditambahkan', 'success');
            setModalOpen(false);
            fetchLocations();
        } catch {
            showToast('Gagal menyimpan lokasi', 'error');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus lokasi ini?')) return;
        try {
            await fetch(`/api/locations/${id}`, { method: 'DELETE' });
            showToast('Lokasi berhasil dihapus', 'success');
            fetchLocations();
        } catch {
            showToast('Gagal menghapus lokasi', 'error');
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
                        <h2>Manajemen Lokasi</h2>
                        <p>Kelola data lokasi dan cabang bank</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={18} /> Tambah Lokasi
                    </button>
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
                                    <th>No</th>
                                    <th>Nama Lokasi</th>
                                    <th>Tipe</th>
                                    <th>Alamat</th>
                                    <th>Telepon</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {locations.length === 0 ? (
                                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data lokasi</td></tr>
                                ) : (
                                    locations.map((loc, i) => (
                                        <tr key={loc.id}>
                                            <td>{i + 1}</td>
                                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{loc.name}</td>
                                            <td><span className={`badge badge-${loc.type}`}>{typeLabels[loc.type] || loc.type}</span></td>
                                            <td>{loc.address || '-'}</td>
                                            <td>{loc.phone || '-'}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <button className="btn-icon edit" onClick={() => openEdit(loc)}><Pencil size={15} /></button>
                                                    <button className="btn-icon delete" onClick={() => handleDelete(loc.id)}><Trash2 size={15} /></button>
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
                            <span className="modal-title">{editing ? 'Edit Lokasi' : 'Tambah Lokasi Baru'}</span>
                            <button className="modal-close" onClick={() => setModalOpen(false)}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Nama Lokasi *</label>
                                    <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama lokasi / cabang" />
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Tipe Lokasi</label>
                                        <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                                            {Object.entries(typeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Telepon</label>
                                        <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Nomor telepon" />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Alamat</label>
                                    <textarea className="form-textarea" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Alamat lengkap..."></textarea>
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
