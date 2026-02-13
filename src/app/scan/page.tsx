'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { ScanBarcode, CheckCircle2, XCircle, ArrowDownCircle, ArrowUpCircle, Volume2, VolumeX, Trash2 } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

interface ScannedItem {
    id: number;
    code: string;
    barcode: string;
    name: string;
    category_name: string;
    location_name: string;
    quantity: number;
    unit: string;
    condition: string;
    purchase_price: number;
}

interface ScanLog {
    id: number;
    time: string;
    itemName: string;
    itemCode: string;
    type: 'masuk' | 'keluar';
    quantity: number;
    success: boolean;
    message: string;
}

const conditionLabels: Record<string, string> = {
    baik: 'Baik', rusak_ringan: 'Rusak Ringan',
    rusak_berat: 'Rusak Berat', dalam_perbaikan: 'Dalam Perbaikan',
};


// Beep sound using Web Audio API
function playBeep(success: boolean) {
    try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = success ? 880 : 280;
        gain.gain.value = 0.3;
        osc.start();
        osc.stop(ctx.currentTime + (success ? 0.15 : 0.4));
    } catch { /* audio not supported */ }
}

export default function ScanPage() {
    const { formatCurrency } = useSettings();
    const [scanInput, setScanInput] = useState('');
    const [mode, setMode] = useState<'masuk' | 'keluar'>('masuk');
    const [quantity, setQuantity] = useState(1);
    const [scannedItem, setScannedItem] = useState<ScannedItem | null>(null);
    const [scanLogs, setScanLogs] = useState<ScanLog[]>([]);
    const [status, setStatus] = useState<'idle' | 'scanning' | 'found' | 'not_found' | 'processing' | 'success' | 'error'>('idle');
    const [statusMessage, setStatusMessage] = useState('');
    const [soundOn, setSoundOn] = useState(true);
    const [autoSubmit, setAutoSubmit] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const lastKeyTime = useRef(0);
    const scanBuffer = useRef('');
    const logIdRef = useRef(0);

    // Keep input focused
    const focusInput = useCallback(() => {
        if (inputRef.current) inputRef.current.focus();
    }, []);

    useEffect(() => {
        focusInput();
        const interval = setInterval(focusInput, 1000);
        return () => clearInterval(interval);
    }, [focusInput]);

    // Lookup item by barcode or code
    const lookupItem = useCallback(async (value: string) => {
        setStatus('scanning');
        setStatusMessage('Mencari barang...');
        try {
            // Try barcode first, then code
            let res = await fetch(`/api/items/lookup?barcode=${encodeURIComponent(value)}`);
            if (!res.ok) {
                res = await fetch(`/api/items/lookup?code=${encodeURIComponent(value)}`);
            }
            if (res.ok) {
                const item = await res.json();
                setScannedItem(item);
                setStatus('found');
                setStatusMessage(`Ditemukan: ${item.name}`);
                if (soundOn) playBeep(true);

                // Auto submit if enabled
                if (autoSubmit) {
                    await processTransaction(item);
                }
            } else {
                setScannedItem(null);
                setStatus('not_found');
                setStatusMessage(`Barang dengan barcode "${value}" tidak ditemukan`);
                if (soundOn) playBeep(false);
            }
        } catch {
            setStatus('error');
            setStatusMessage('Gagal mencari barang');
            if (soundOn) playBeep(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [soundOn, autoSubmit, mode, quantity]);

    // Detect scanner input (rapid keystrokes)
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        const now = Date.now();
        const timeSinceLastKey = now - lastKeyTime.current;

        if (e.key === 'Enter') {
            e.preventDefault();
            const value = scanInput.trim();
            if (value) {
                lookupItem(value);
                setScanInput('');
                scanBuffer.current = '';
            }
            return;
        }

        // Detect scanner: rapid input (< 50ms between keys)
        if (timeSinceLastKey < 50 && timeSinceLastKey > 0) {
            scanBuffer.current += e.key;
        } else {
            scanBuffer.current = e.key;
        }

        lastKeyTime.current = now;
    }, [scanInput, lookupItem]);

    // Process transaction
    const processTransaction = async (item?: ScannedItem) => {
        const targetItem = item || scannedItem;
        if (!targetItem) return;

        setStatus('processing');
        setStatusMessage('Memproses transaksi...');

        try {
            const res = await fetch('/api/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    item_id: targetItem.id,
                    type: mode,
                    quantity,
                    notes: `Scan barcode: ${targetItem.barcode || targetItem.code}`,
                }),
            });

            if (res.ok) {
                setStatus('success');
                const msg = `${mode === 'masuk' ? '+' : '-'}${quantity} ${targetItem.unit} — ${targetItem.name}`;
                setStatusMessage(msg);
                if (soundOn) playBeep(true);

                // Add to log
                const newLog: ScanLog = {
                    id: ++logIdRef.current,
                    time: new Date().toLocaleTimeString('id-ID'),
                    itemName: targetItem.name,
                    itemCode: targetItem.code,
                    type: mode,
                    quantity,
                    success: true,
                    message: msg,
                };
                setScanLogs(prev => [newLog, ...prev]);

                // Reset for next scan
                setScannedItem(null);
                setQuantity(1);
                setTimeout(() => {
                    setStatus('idle');
                    setStatusMessage('');
                    focusInput();
                }, 1500);
            } else {
                const data = await res.json();
                throw new Error(data.error || 'Gagal');
            }
        } catch (err) {
            setStatus('error');
            const errorMsg = (err as Error).message;
            setStatusMessage(`Error: ${errorMsg}`);
            if (soundOn) playBeep(false);

            const newLog: ScanLog = {
                id: ++logIdRef.current,
                time: new Date().toLocaleTimeString('id-ID'),
                itemName: targetItem.name,
                itemCode: targetItem.code,
                type: mode,
                quantity,
                success: false,
                message: errorMsg,
            };
            setScanLogs(prev => [newLog, ...prev]);
        }
    };

    const statusColor = {
        idle: 'var(--text-muted)',
        scanning: 'var(--accent-blue)',
        found: 'var(--accent-green)',
        not_found: 'var(--accent-red, #ef4444)',
        processing: 'var(--accent-blue)',
        success: 'var(--accent-green)',
        error: 'var(--accent-red, #ef4444)',
    };

    return (
        <>
            <div className="page-header">
                <div className="page-header-actions">
                    <div>
                        <h2>Scan Barcode</h2>
                        <p>Transaksi cepat menggunakan barcode scanner</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button
                            className={`btn ${soundOn ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setSoundOn(!soundOn)}
                            title={soundOn ? 'Suara Aktif' : 'Suara Mati'}
                            style={{ padding: '8px 12px' }}
                        >
                            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mode Selection */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Mode Transaksi:</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button
                            className={`btn ${mode === 'masuk' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setMode('masuk')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                background: mode === 'masuk' ? 'var(--accent-green)' : undefined,
                                borderColor: mode === 'masuk' ? 'var(--accent-green)' : undefined,
                            }}
                        >
                            <ArrowDownCircle size={16} /> Barang Masuk
                        </button>
                        <button
                            className={`btn ${mode === 'keluar' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setMode('keluar')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                background: mode === 'keluar' ? 'var(--accent-red, #ef4444)' : undefined,
                                borderColor: mode === 'keluar' ? 'var(--accent-red, #ef4444)' : undefined,
                            }}
                        >
                            <ArrowUpCircle size={16} /> Barang Keluar
                        </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Qty:</span>
                        <input
                            className="form-input"
                            type="number"
                            min={1}
                            value={quantity}
                            onChange={e => setQuantity(parseInt(e.target.value) || 1)}
                            style={{ width: 70, textAlign: 'center' }}
                        />
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', marginLeft: 8, cursor: 'pointer' }}>
                        <input type="checkbox" checked={autoSubmit} onChange={e => setAutoSubmit(e.target.checked)} style={{ accentColor: 'var(--accent-blue)' }} />
                        Auto-submit saat scan
                    </label>
                </div>
            </div>

            {/* Scanner Input */}
            <div className="card" style={{ marginBottom: 24, position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                        width: 48, height: 48, borderRadius: 12,
                        background: `${statusColor[status]}20`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0,
                    }}>
                        <ScanBarcode size={24} style={{ color: statusColor[status] }} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <input
                            ref={inputRef}
                            className="form-input"
                            value={scanInput}
                            onChange={e => setScanInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Scan barcode di sini atau ketik manual lalu Enter..."
                            autoFocus
                            style={{
                                fontSize: 18, fontWeight: 600, letterSpacing: 1,
                                border: `2px solid ${statusColor[status]}40`,
                                background: 'rgba(15, 23, 42, 0.5)',
                            }}
                        />
                    </div>
                </div>
                {statusMessage && (
                    <div style={{
                        marginTop: 12, padding: '8px 12px', borderRadius: 8,
                        background: `${statusColor[status]}15`,
                        color: statusColor[status],
                        fontSize: 14, fontWeight: 500,
                        display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                        {status === 'success' || status === 'found' ? <CheckCircle2 size={16} /> : status === 'not_found' || status === 'error' ? <XCircle size={16} /> : null}
                        {statusMessage}
                    </div>
                )}
            </div>

            {/* Scanned Item Detail */}
            {scannedItem && status !== 'success' && (
                <div className="card" style={{ marginBottom: 24 }}>
                    <div className="card-header">
                        <span className="card-title">Barang Ditemukan</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginTop: 12 }}>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kode</span>
                            <div style={{ fontWeight: 700, color: 'var(--accent-blue)', fontSize: 16 }}>{scannedItem.code}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nama Barang</span>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 16 }}>{scannedItem.name}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Barcode</span>
                            <div style={{ fontWeight: 500, fontFamily: 'monospace' }}>{scannedItem.barcode || '-'}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kategori</span>
                            <div>{scannedItem.category_name || '-'}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Lokasi</span>
                            <div>{scannedItem.location_name || '-'}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Stok Saat Ini</span>
                            <div style={{ fontWeight: 700, fontSize: 18 }}>{scannedItem.quantity} {scannedItem.unit}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kondisi</span>
                            <div><span className={`badge badge-${scannedItem.condition}`}>{conditionLabels[scannedItem.condition]}</span></div>
                        </div>
                        <div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Harga</span>
                            <div className="currency" style={{ fontWeight: 600 }}>{formatCurrency(scannedItem.purchase_price)}</div>
                        </div>
                    </div>
                    <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
                        <button
                            className="btn btn-primary"
                            onClick={() => processTransaction()}
                            disabled={status === 'processing'}
                            style={{
                                background: mode === 'masuk' ? 'var(--accent-green)' : 'var(--accent-red, #ef4444)',
                                borderColor: mode === 'masuk' ? 'var(--accent-green)' : 'var(--accent-red, #ef4444)',
                                display: 'flex', alignItems: 'center', gap: 6,
                            }}
                        >
                            {mode === 'masuk' ? <ArrowDownCircle size={16} /> : <ArrowUpCircle size={16} />}
                            {status === 'processing' ? 'Memproses...' : `Konfirmasi ${mode === 'masuk' ? 'Masuk' : 'Keluar'} (${quantity} ${scannedItem.unit})`}
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={() => { setScannedItem(null); setStatus('idle'); setStatusMessage(''); focusInput(); }}
                        >
                            Batal
                        </button>
                    </div>
                </div>
            )}

            {/* Scan History */}
            <div className="card">
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="card-title">Riwayat Scan Session</span>
                    {scanLogs.length > 0 && (
                        <button className="btn btn-secondary" onClick={() => setScanLogs([])} style={{ padding: '4px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Trash2 size={12} /> Bersihkan
                        </button>
                    )}
                </div>
                {scanLogs.length === 0 ? (
                    <div className="empty-state" style={{ padding: 40 }}>
                        <ScanBarcode size={40} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
                        <p className="empty-state-text">Belum ada scan. Arahkan barcode scanner ke input di atas.</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Atau ketik kode/barcode manual lalu tekan Enter</p>
                    </div>
                ) : (
                    <div className="transaction-list">
                        {scanLogs.map(log => (
                            <div key={log.id} className="transaction-item">
                                <div className={`transaction-icon ${log.success ? log.type : 'hapus'}`}>
                                    {log.success
                                        ? (log.type === 'masuk' ? <ArrowDownCircle size={18} /> : <ArrowUpCircle size={18} />)
                                        : <XCircle size={18} />
                                    }
                                </div>
                                <div className="transaction-info">
                                    <div className="transaction-info-name">{log.itemName}</div>
                                    <div className="transaction-info-code">{log.itemCode} • {log.message}</div>
                                </div>
                                <div className="transaction-meta">
                                    <div className={`transaction-meta-qty ${log.type}`}>
                                        {log.success ? `${log.type === 'masuk' ? '+' : '-'}${log.quantity}` : 'GAGAL'}
                                    </div>
                                    <div className="transaction-meta-date">{log.time}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
