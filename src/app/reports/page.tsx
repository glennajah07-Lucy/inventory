'use client';

import { useEffect, useState } from 'react';
import { FileBarChart, FileSpreadsheet, FileText, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useSettings } from '@/context/SettingsContext';

interface ReportData {
    summary: {
        totalItems: number;
        totalQuantity: number;
        totalValue: number;
        lowStockCount: number;
        totalCategories: number;
        totalLocations: number;
    };
    byCondition: { condition: string; count: number; total_qty: number }[];
    byCategory: { name: string; count: number; total_qty: number; total_value: number }[];
    byLocation: { name: string; type: string; count: number; total_qty: number; total_value: number }[];
    allItems: {
        code: string; barcode: string; name: string;
        category_name: string; location_name: string;
        quantity: number; unit: string; condition: string;
        purchase_price: number; total_value: number;
        purchase_date: string; description: string;
    }[];
}

const conditionLabels: Record<string, string> = {
    baik: 'Baik', rusak_ringan: 'Rusak Ringan',
    rusak_berat: 'Rusak Berat', dalam_perbaikan: 'Dalam Perbaikan',
};

function getTimestamp(): string {
    return new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getFileDate(): string {
    return new Date().toISOString().split('T')[0];
}

const barColors = ['blue', 'green', 'purple', 'orange'];

export default function ReportsPage() {
    const { formatCurrency, formatDate, settings } = useSettings();
    const [data, setData] = useState<ReportData | null>(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/reports')
            .then(r => r.json())
            .then(d => { setData(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    // ==================== EXCEL EXPORT ====================
    const exportExcel = () => {
        if (!data) return;
        setExporting('excel');

        try {
            const wb = XLSX.utils.book_new();
            const companyName = settings.company_name || 'BankInventory';
            const reportTitle = settings.report_title || 'Laporan Inventory';

            // Sheet 1: Ringkasan
            const summaryData = [
                [`${reportTitle} - ${companyName}`],
                [`Tanggal: ${getTimestamp()}`],
                [''],
                ['Metrik', 'Nilai'],
                ['Total Jenis Barang', data.summary.totalItems],
                ['Total Kuantitas Barang', data.summary.totalQuantity],
                ['Total Nilai Aset', data.summary.totalValue],
                ['Barang Stok Rendah (<5)', data.summary.lowStockCount],
                ['Jumlah Kategori', data.summary.totalCategories],
                ['Jumlah Lokasi', data.summary.totalLocations],
            ];
            const wsRingkasan = XLSX.utils.aoa_to_sheet(summaryData);
            wsRingkasan['!cols'] = [{ wch: 30 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');

            // Sheet 2: Per Kategori
            const catHeader = [['Kategori', 'Jenis Barang', 'Total Qty', 'Total Nilai']];
            const catData = data.byCategory.map(c => [c.name, c.count, c.total_qty, c.total_value]);
            const wsCat = XLSX.utils.aoa_to_sheet([...catHeader, ...catData]);
            wsCat['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsCat, 'Per Kategori');

            // Sheet 3: Per Lokasi
            const locHeader = [['Lokasi', 'Tipe', 'Jenis Barang', 'Total Qty', 'Total Nilai']];
            const locData = data.byLocation.map(l => [l.name, l.type, l.count, l.total_qty, l.total_value]);
            const wsLoc = XLSX.utils.aoa_to_sheet([...locHeader, ...locData]);
            wsLoc['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsLoc, 'Per Lokasi');

            // Sheet 4: Per Kondisi
            const condHeader = [['Kondisi', 'Jumlah Barang', 'Total Qty']];
            const condData = data.byCondition.map(c => [conditionLabels[c.condition] || c.condition, c.count, c.total_qty]);
            const wsCond = XLSX.utils.aoa_to_sheet([...condHeader, ...condData]);
            wsCond['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 15 }];
            XLSX.utils.book_append_sheet(wb, wsCond, 'Per Kondisi');

            // Sheet 5: Daftar Semua Barang
            const itemHeader = [['Kode', 'Barcode', 'Nama Barang', 'Kategori', 'Lokasi', 'Qty', 'Satuan', 'Kondisi', 'Harga Beli', 'Total Nilai', 'Tgl Beli', 'Deskripsi']];
            const itemData = data.allItems.map(i => [
                i.code, i.barcode || '-', i.name, i.category_name || '-', i.location_name || '-',
                i.quantity, i.unit, conditionLabels[i.condition] || i.condition,
                i.purchase_price, i.total_value,
                i.purchase_date ? new Date(i.purchase_date).toLocaleDateString('id-ID') : '-',
                i.description || '-',
            ]);
            const wsItems = XLSX.utils.aoa_to_sheet([...itemHeader, ...itemData]);
            wsItems['!cols'] = [
                { wch: 12 }, { wch: 18 }, { wch: 30 }, { wch: 18 }, { wch: 18 },
                { wch: 8 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
                { wch: 14 }, { wch: 30 },
            ];
            XLSX.utils.book_append_sheet(wb, wsItems, 'Daftar Barang');

            XLSX.writeFile(wb, `Laporan_Inventory_${getFileDate()}.xlsx`);
        } catch (err) {
            console.error('Excel export error:', err);
            alert('Gagal export Excel');
        } finally {
            setExporting(null);
        }
    };

    // ==================== PDF EXPORT ====================
    const exportPDF = () => {
        if (!data) return;
        setExporting('pdf');

        try {
            const doc = new jsPDF('landscape', 'mm', 'a4');
            const pageWidth = doc.internal.pageSize.getWidth();
            const companyName = settings.company_name || 'BankInventory';
            const reportTitle = settings.report_title || 'Laporan Inventory';
            const reportFooter = settings.report_footer || `Dokumen ini digenerate oleh ${companyName}`;

            // Header
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text(`${companyName} - ${reportTitle}`, 14, 20);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(`Tanggal: ${getTimestamp()}`, 14, 27);
            doc.setDrawColor(99, 102, 241);
            doc.setLineWidth(0.5);
            doc.line(14, 30, pageWidth - 14, 30);

            // Page 1: Ringkasan
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Ringkasan Umum', 14, 40);

            autoTable(doc, {
                startY: 44,
                head: [['Metrik', 'Nilai']],
                body: [
                    ['Total Jenis Barang', String(data.summary.totalItems)],
                    ['Total Kuantitas Barang', data.summary.totalQuantity.toLocaleString()],
                    ['Total Nilai Aset', formatCurrency(data.summary.totalValue)],
                    ['Barang Stok Rendah (<5)', String(data.summary.lowStockCount)],
                    ['Jumlah Kategori', String(data.summary.totalCategories)],
                    ['Jumlah Lokasi', String(data.summary.totalLocations)],
                ],
                theme: 'grid',
                headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 10 },
                columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
            });

            // Per Kategori table
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let finalY = (doc as any).lastAutoTable?.finalY || 90;

            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Laporan per Kategori', 14, finalY + 12);

            autoTable(doc, {
                startY: finalY + 16,
                head: [['Kategori', 'Jenis', 'Total Qty', 'Total Nilai']],
                body: data.byCategory.map(c => [c.name, String(c.count), String(c.total_qty), formatCurrency(c.total_value)]),
                theme: 'grid',
                headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 10 },
                columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
            });

            // Per Lokasi table
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            finalY = (doc as any).lastAutoTable?.finalY || finalY + 60;

            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Laporan per Lokasi', 14, finalY + 12);

            autoTable(doc, {
                startY: finalY + 16,
                head: [['Lokasi', 'Tipe', 'Jenis', 'Total Qty', 'Total Nilai']],
                body: data.byLocation.map(l => [l.name, l.type, String(l.count), String(l.total_qty), formatCurrency(l.total_value)]),
                theme: 'grid',
                headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 10 },
                columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
            });

            // Per Kondisi table
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            finalY = (doc as any).lastAutoTable?.finalY || finalY + 60;

            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Laporan Kondisi Barang', 14, finalY + 12);

            autoTable(doc, {
                startY: finalY + 16,
                head: [['Kondisi', 'Jumlah Barang', 'Total Qty']],
                body: data.byCondition.map(c => [conditionLabels[c.condition] || c.condition, String(c.count), String(c.total_qty)]),
                theme: 'grid',
                headStyles: { fillColor: [139, 92, 246], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 10 },
                columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
            });

            // New page: Daftar Semua Barang
            doc.addPage('landscape');
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Daftar Semua Barang', 14, 20);

            autoTable(doc, {
                startY: 24,
                head: [['Kode', 'Nama', 'Kategori', 'Lokasi', 'Qty', 'Satuan', 'Kondisi', 'Harga', 'Total Nilai']],
                body: data.allItems.map(i => [
                    i.code, i.name, i.category_name || '-', i.location_name || '-',
                    String(i.quantity), i.unit, conditionLabels[i.condition] || i.condition,
                    formatCurrency(i.purchase_price), formatCurrency(i.total_value),
                ]),
                theme: 'grid',
                headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold', fontSize: 8 },
                styles: { fontSize: 8 },
                columnStyles: {
                    4: { halign: 'right' },
                    7: { halign: 'right' },
                    8: { halign: 'right' },
                },
            });

            // Footer on all pages
            const totalPages = doc.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(150);
                doc.text(`Halaman ${i} dari ${totalPages} | ${reportFooter} — ${getTimestamp()}`, 14, doc.internal.pageSize.getHeight() - 10);
            }

            doc.save(`Laporan_Inventory_${getFileDate()}.pdf`);
        } catch (err) {
            console.error('PDF export error:', err);
            alert('Gagal export PDF');
        } finally {
            setExporting(null);
        }
    };

    if (loading) {
        return <div className="loading"><div className="spinner"></div></div>;
    }

    if (!data) {
        return <div className="empty-state"><p className="empty-state-text">Gagal memuat data laporan</p></div>;
    }

    const maxCatQty = Math.max(...(data.byCategory.map(c => c.total_qty)), 1);
    const maxLocQty = Math.max(...(data.byLocation.map(c => c.total_qty)), 1);

    return (
        <>
            <div className="page-header">
                <div className="page-header-actions">
                    <div>
                        <h2>Laporan Inventory</h2>
                        <p>Laporan lengkap aset dan barang perbankan</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                            className="btn btn-primary"
                            onClick={exportExcel}
                            disabled={exporting !== null}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#10b981', borderColor: '#10b981' }}
                        >
                            <FileSpreadsheet size={16} />
                            {exporting === 'excel' ? 'Mengexport...' : 'Export Excel'}
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={exportPDF}
                            disabled={exporting !== null}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#ef4444', borderColor: '#ef4444' }}
                        >
                            <FileText size={16} />
                            {exporting === 'pdf' ? 'Mengexport...' : 'Export PDF'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Export Info */}
            <div className="card" style={{ marginBottom: 16, padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Download size={16} style={{ color: 'var(--accent-blue)' }} />
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    <strong>Export</strong>: Excel (multi-sheet: Ringkasan, Kategori, Lokasi, Kondisi, Daftar Barang) | PDF (laporan lengkap dengan tabel)
                </span>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
                    <FileBarChart size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Data realtime • {data.allItems.length} barang
                </span>
            </div>

            {/* Summary */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-header">
                    <span className="card-title">Ringkasan Umum</span>
                </div>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Metrik</th>
                                <th>Nilai</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Total Jenis Barang</td><td style={{ fontWeight: 700 }}>{data.summary.totalItems}</td></tr>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Total Kuantitas</td><td style={{ fontWeight: 700 }}>{data.summary.totalQuantity.toLocaleString()}</td></tr>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Total Nilai Aset</td><td style={{ fontWeight: 700 }} className="currency">{formatCurrency(data.summary.totalValue)}</td></tr>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Stok Rendah (&lt;5)</td><td style={{ fontWeight: 700, color: 'var(--accent-orange)' }}>{data.summary.lowStockCount}</td></tr>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Jumlah Kategori</td><td style={{ fontWeight: 700 }}>{data.summary.totalCategories}</td></tr>
                            <tr><td style={{ color: 'var(--text-primary)' }}>Jumlah Lokasi</td><td style={{ fontWeight: 700 }}>{data.summary.totalLocations}</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="content-grid">
                {/* By Category */}
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Laporan per Kategori</span>
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Kategori</th>
                                    <th>Jenis</th>
                                    <th>Total Qty</th>
                                    <th>Total Nilai</th>
                                    <th>Distribusi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.byCategory.map((c, i) => (
                                    <tr key={c.name}>
                                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                                        <td>{c.count}</td>
                                        <td style={{ fontWeight: 600 }}>{c.total_qty}</td>
                                        <td className="currency">{formatCurrency(c.total_value)}</td>
                                        <td style={{ width: '25%' }}>
                                            <div className="chart-bar-track">
                                                <div className={`chart-bar-fill ${barColors[i % barColors.length]}`} style={{ width: `${(c.total_qty / maxCatQty) * 100}%` }} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* By Location */}
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Laporan per Lokasi</span>
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Lokasi</th>
                                    <th>Jenis</th>
                                    <th>Total Qty</th>
                                    <th>Total Nilai</th>
                                    <th>Distribusi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.byLocation.map((l, i) => (
                                    <tr key={l.name}>
                                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{l.name}</td>
                                        <td>{l.count}</td>
                                        <td style={{ fontWeight: 600 }}>{l.total_qty}</td>
                                        <td className="currency">{formatCurrency(l.total_value)}</td>
                                        <td style={{ width: '25%' }}>
                                            <div className="chart-bar-track">
                                                <div className={`chart-bar-fill ${barColors[i % barColors.length]}`} style={{ width: `${(l.total_qty / maxLocQty) * 100}%` }} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* By Condition */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-header">
                    <span className="card-title">Laporan Kondisi Barang</span>
                </div>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Kondisi</th>
                                <th>Jumlah Barang</th>
                                <th>Total Qty</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.byCondition.map(c => (
                                <tr key={c.condition}>
                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{conditionLabels[c.condition] || c.condition}</td>
                                    <td style={{ fontWeight: 700, fontSize: 18 }}>{c.count}</td>
                                    <td style={{ fontWeight: 600 }}>{c.total_qty}</td>
                                    <td><span className={`badge badge-${c.condition}`}>{conditionLabels[c.condition] || c.condition}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* All Items Preview */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">Daftar Semua Barang ({data.allItems.length} item)</span>
                </div>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Kode</th>
                                <th>Nama</th>
                                <th>Kategori</th>
                                <th>Lokasi</th>
                                <th>Qty</th>
                                <th>Kondisi</th>
                                <th>Harga</th>
                                <th>Total</th>
                                <th>Tgl Beli</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.allItems.map(item => (
                                <tr key={item.code}>
                                    <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{item.code}</td>
                                    <td style={{ color: 'var(--text-primary)' }}>{item.name}</td>
                                    <td>{item.category_name || '-'}</td>
                                    <td>{item.location_name || '-'}</td>
                                    <td style={{ fontWeight: 600 }}>{item.quantity} {item.unit}</td>
                                    <td><span className={`badge badge-${item.condition}`}>{conditionLabels[item.condition]}</span></td>
                                    <td className="currency">{formatCurrency(item.purchase_price)}</td>
                                    <td className="currency" style={{ fontWeight: 600 }}>{formatCurrency(item.total_value)}</td>
                                    <td style={{ fontSize: 12 }}>{formatDate(item.purchase_date)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
