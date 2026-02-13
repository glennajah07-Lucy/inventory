'use client';

import Sidebar from "@/components/Sidebar";
import { SettingsProvider } from "@/context/SettingsContext";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    return (
        <SettingsProvider>
            <div className="app-layout">
                <Sidebar />
                <main className="main-content">
                    {children}
                </main>
            </div>
        </SettingsProvider>
    );
}
