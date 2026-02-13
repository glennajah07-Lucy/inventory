'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';

interface SettingsContextType {
    settings: Record<string, string>;
    loading: boolean;
    getSetting: (key: string, fallback?: string) => string;
    formatCurrency: (amount: number) => string;
    formatDate: (dateStr: string) => string;
    refresh: () => void;
}

const SettingsContext = createContext<SettingsContextType>({
    settings: {},
    loading: true,
    getSetting: () => '',
    formatCurrency: (n) => String(n),
    formatDate: (d) => d,
    refresh: () => { },
});

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);

    const fetchSettings = useCallback(() => {
        fetch('/api/settings')
            .then(r => r.json())
            .then(d => {
                setSettings(d.flat || {});
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    const getSetting = useCallback((key: string, fallback = ''): string => {
        return settings[key] || fallback;
    }, [settings]);

    const formatCurrency = useCallback((amount: number): string => {
        const currency = settings.currency || 'IDR';
        const localeMap: Record<string, string> = {
            'IDR': 'id-ID', 'USD': 'en-US', 'EUR': 'de-DE', 'SGD': 'en-SG',
        };
        try {
            return new Intl.NumberFormat(localeMap[currency] || 'id-ID', {
                style: 'currency', currency, minimumFractionDigits: 0,
            }).format(amount);
        } catch {
            return `${currency} ${amount.toLocaleString()}`;
        }
    }, [settings]);

    const formatDate = useCallback((dateStr: string): string => {
        if (!dateStr) return '-';
        const fmt = settings.date_format || 'id-ID';
        if (fmt === 'ISO') return new Date(dateStr).toISOString().split('T')[0];
        try {
            return new Date(dateStr).toLocaleDateString(fmt, { day: '2-digit', month: 'short', year: 'numeric' });
        } catch {
            return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        }
    }, [settings]);

    return (
        <SettingsContext.Provider value={{ settings, loading, getSetting, formatCurrency, formatDate, refresh: fetchSettings }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
