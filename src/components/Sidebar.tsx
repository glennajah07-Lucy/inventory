'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    Package,
    Tags,
    MapPin,
    ArrowLeftRight,
    ScanBarcode,
    FileBarChart,
    Settings,
    Building2,
} from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

const navLinks = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/items', label: 'Barang', icon: Package },
    { href: '/categories', label: 'Kategori', icon: Tags },
    { href: '/locations', label: 'Lokasi / Cabang', icon: MapPin },
    { href: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
    { href: '/scan', label: 'Scan Barcode', icon: ScanBarcode },
    { href: '/reports', label: 'Laporan', icon: FileBarChart },
    { href: '/settings', label: 'Pengaturan', icon: Settings },
];

export default function Sidebar() {
    const pathname = usePathname();
    const { getSetting } = useSettings();

    const companyName = getSetting('company_name', 'BankInventory');

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="sidebar-brand-icon">
                    <Building2 size={20} />
                </div>
                <div>
                    <h1>{companyName}</h1>
                    <p>Sistem Manajemen Aset</p>
                </div>
            </div>
            <nav className="sidebar-nav">
                <span className="sidebar-section-title">Menu Utama</span>
                {navLinks.map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href ||
                        (link.href !== '/' && pathname.startsWith(link.href));
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`sidebar-link ${isActive ? 'active' : ''}`}
                        >
                            <Icon className="sidebar-icon" size={20} />
                            {link.label}
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}
