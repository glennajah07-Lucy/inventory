'use client';

import { useEffect, useState } from 'react';
import { Settings, Building2, Package, FileText, Globe, Save, CheckCircle2, RotateCcw } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

interface SettingItem {
    key: string;
    value: string;
    label: string;
    group: string;
}

interface GroupedSettings {
    [group: string]: Record<string, { value: string; label: string }>;
}

const groupMeta: Record<string, { title: string; description: string; icon: React.ReactNode; color: string }> = {
    company: {
        title: 'Profil Perusahaan',
        description: 'Informasi perusahaan untuk header laporan dan identitas sistem',
        icon: <Building2 size={20} />,
        color: 'var(--accent-blue)',
    },
    stock: {
        title: 'Pengaturan Stok',
        description: 'Konfigurasi batas stok minimum dan satuan default',
        icon: <Package size={20} />,
        color: 'var(--accent-green)',
    },
    report: {
        title: 'Pengaturan Laporan',
        description: 'Judul dan footer yang muncul di laporan PDF/Excel',
        icon: <FileText size={20} />,
        color: 'var(--accent-purple)',
    },
    general: {
        title: 'Pengaturan Umum',
        description: 'Preferensi tampilan dan format aplikasi',
        icon: <Globe size={20} />,
        color: 'var(--accent-orange)',
    },
};

const groupOrder = ['company', 'stock', 'report', 'general'];

export default function SettingsPage() {
    const { refresh: refreshGlobalSettings } = useSettings();
    const [grouped, setGrouped] = useState<GroupedSettings>({});
    const [original, setOriginal] = useState<GroupedSettings>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [raw, setRaw] = useState<SettingItem[]>([]);

    useEffect(() => {
        fetch('/api/settings')
            .then(r => r.json())
            .then(d => {
                setGrouped(d.grouped || {});
                setOriginal(JSON.parse(JSON.stringify(d.grouped || {})));
                setRaw(d.raw || []);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    const updateSetting = (group: string, key: string, value: string) => {
        setGrouped(prev => ({
            ...prev,
            [group]: {
                ...prev[group],
                [key]: { ...prev[group][key], value },
            },
        }));
    };

    const hasChanges = (): boolean => {
        return JSON.stringify(grouped) !== JSON.stringify(original);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Collect all changed settings
            const changes: Record<string, string> = {};
            for (const group of Object.keys(grouped)) {
                for (const key of Object.keys(grouped[group])) {
                    if (grouped[group][key].value !== original[group]?.[key]?.value) {
                        changes[key] = grouped[group][key].value;
                    }
                }
            }

            if (Object.keys(changes).length === 0) {
                setSaving(false);
                return;
            }

            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ settings: changes }),
            });

            if (res.ok) {
                setOriginal(JSON.parse(JSON.stringify(grouped)));
                setSaved(true);
                refreshGlobalSettings();
                setTimeout(() => setSaved(false), 3000);
            }
        } catch (err) {
            console.error(err);
            alert('Gagal menyimpan pengaturan');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        setGrouped(JSON.parse(JSON.stringify(original)));
    };

    const renderInput = (group: string, key: string, item: { value: string; label: string }) => {
        // Special cases for select inputs
        if (key === 'currency') {
            return (
                <select
                    className="form-select"
                    value={item.value}
                    onChange={e => updateSetting(group, key, e.target.value)}
                >
                    <option value="IDR">IDR - Rupiah Indonesia</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="SGD">SGD - Singapore Dollar</option>
                </select>
            );
        }

        if (key === 'date_format') {
            return (
                <select
                    className="form-select"
                    value={item.value}
                    onChange={e => updateSetting(group, key, e.target.value)}
                >
                    <option value="id-ID">Indonesia (11 Feb 2026)</option>
                    <option value="en-US">English US (Feb 11, 2026)</option>
                    <option value="en-GB">English UK (11 Feb 2026)</option>
                    <option value="ISO">ISO (2026-02-11)</option>
                </select>
            );
        }

        if (key === 'default_unit') {
            return (
                <select
                    className="form-select"
                    value={item.value}
                    onChange={e => updateSetting(group, key, e.target.value)}
                >
                    <option value="unit">Unit</option>
                    <option value="pcs">Pcs</option>
                    <option value="set">Set</option>
                    <option value="buah">Buah</option>
                    <option value="lembar">Lembar</option>
                    <option value="pack">Pack</option>
                    <option value="roll">Roll</option>
                    <option value="box">Box</option>
                </select>
            );
        }

        // Number fields
        if (key === 'low_stock_threshold' || key === 'items_per_page') {
            return (
                <input
                    className="form-input"
                    type="number"
                    min={1}
                    value={item.value}
                    onChange={e => updateSetting(group, key, e.target.value)}
                    style={{ maxWidth: 120 }}
                />
            );
        }

        // Textarea for longer fields
        if (key === 'company_address' || key === 'report_footer') {
            return (
                <textarea
                    className="form-input"
                    value={item.value}
                    onChange={e => updateSetting(group, key, e.target.value)}
                    rows={2}
                    style={{ resize: 'vertical' }}
                />
            );
        }

        // Default text input
        return (
            <input
                className="form-input"
                value={item.value}
                onChange={e => updateSetting(group, key, e.target.value)}
            />
        );
    };

    if (loading) {
        return <div className="loading"><div className="spinner"></div></div>;
    }

    return (
        <>
            <div className="page-header">
                <div className="page-header-actions">
                    <div>
                        <h2>Pengaturan</h2>
                        <p>Konfigurasi sistem dan preferensi aplikasi</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {saved && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-green)', fontSize: 13, fontWeight: 500 }}>
                                <CheckCircle2 size={16} /> Tersimpan!
                            </span>
                        )}
                        <button
                            className="btn btn-secondary"
                            onClick={handleReset}
                            disabled={!hasChanges()}
                            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                            <RotateCcw size={16} /> Reset
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={handleSave}
                            disabled={!hasChanges() || saving}
                            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                            <Save size={16} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Info */}
            <div className="card" style={{ marginBottom: 16, padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Settings size={16} style={{ color: 'var(--accent-blue)', animation: hasChanges() ? 'spin 2s linear infinite' : 'none' }} />
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {hasChanges()
                        ? <><strong style={{ color: 'var(--accent-orange)' }}>Ada perubahan belum disimpan</strong> — klik Simpan Perubahan untuk menerapkan</>
                        : <>Semua pengaturan tersimpan • {raw.length} konfigurasi aktif</>
                    }
                </span>
            </div>

            {/* Settings Groups */}
            {groupOrder.map(groupKey => {
                const meta = groupMeta[groupKey];
                const items = grouped[groupKey];
                if (!meta || !items) return null;

                return (
                    <div className="card" key={groupKey} style={{ marginBottom: 20 }}>
                        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{
                                width: 40, height: 40, borderRadius: 10,
                                background: `${meta.color}20`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: meta.color,
                            }}>
                                {meta.icon}
                            </div>
                            <div>
                                <span className="card-title" style={{ marginBottom: 2 }}>{meta.title}</span>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{meta.description}</p>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
                            {Object.entries(items).map(([key, item]) => {
                                const changed = item.value !== original[groupKey]?.[key]?.value;
                                return (
                                    <div key={key} style={{
                                        display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12, alignItems: 'center',
                                        padding: '8px 12px', borderRadius: 8,
                                        background: changed ? `${meta.color}08` : 'transparent',
                                        border: changed ? `1px solid ${meta.color}30` : '1px solid transparent',
                                        transition: 'all 0.2s',
                                    }}>
                                        <label style={{
                                            fontSize: 14, fontWeight: 500,
                                            color: changed ? meta.color : 'var(--text-primary)',
                                        }}>
                                            {item.label}
                                            {changed && <span style={{ marginLeft: 6, fontSize: 10, padding: '1px 6px', borderRadius: 4, background: `${meta.color}20`, color: meta.color }}>diubah</span>}
                                        </label>
                                        {renderInput(groupKey, key, item)}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </>
    );
}
