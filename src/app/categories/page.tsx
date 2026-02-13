'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

interface Category {
    id: number;
    name: string;
    description: string;
    created_at: string;
}

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Category | null>(null);
    const [form, setForm] = useState({ name: '', description: '' });
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

    const showToast = (msg: string, type: string) => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchCategories = useCallback(() => {
        fetch('/api/categories')
            .then(r => r.json())
            .then(d => { setCategories(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => { fetchCategories(); }, [fetchCategories]);

    const openAdd = () => {
        setEditing(null);
        setForm({ name: '', description: '' });
        setModalOpen(true);
    };

    const openEdit = (cat: Category) => {
        setEditing(cat);
        setForm({ name: cat.name, description: cat.description || '' });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const url = editing ? `/api/categories/${editing.id}` : '/api/categories';
            const method = editing ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            if (!res.ok) throw new Error('Gagal menyimpan');
            showToast(editing ? 'Kategori berhasil diperbarui' : 'Kategori berhasil ditambahkan', 'success');
            setModalOpen(false);
            fetchCategories();
        } catch {
            showToast('Gagal menyimpan kategori', 'error');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus kategori ini?')) return;
        try {
            await fetch(`/api/categories/${id}`, { method: 'DELETE' });
            showToast('Kategori berhasil dihapus', 'success');
            fetchCategories();
        } catch {
            showToast('Gagal menghapus kategori', 'error');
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
                        <h2>Manajemen Kategori</h2>
                        <p>Kelola kategori barang inventory</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={18} /> Tambah Kategori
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
                                    <th>Nama Kategori</th>
                                    <th>Deskripsi</th>
                                    <th>Dibuat</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.length === 0 ? (
                                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data kategori</td></tr>
                                ) : (
                                    categories.map((cat, i) => (
                                        <tr key={cat.id}>
                                            <td>{i + 1}</td>
                                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{cat.name}</td>
                                            <td>{cat.description || '-'}</td>
                                            <td>{new Date(cat.created_at).toLocaleDateString('id-ID')}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <button className="btn-icon edit" onClick={() => openEdit(cat)}><Pencil size={15} /></button>
                                                    <button className="btn-icon delete" onClick={() => handleDelete(cat.id)}><Trash2 size={15} /></button>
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
                            <span className="modal-title">{editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}</span>
                            <button className="modal-close" onClick={() => setModalOpen(false)}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Nama Kategori *</label>
                                    <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama kategori" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Deskripsi</label>
                                    <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi kategori..."></textarea>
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
