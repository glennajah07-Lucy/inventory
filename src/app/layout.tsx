import "./globals.css";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";
import ClientLayout from "@/components/ClientLayout";

export async function generateMetadata() {
  let companyName = 'BankInventory';
  let description = 'Aplikasi inventory barang perbankan untuk mengelola aset, kategori, lokasi, dan transaksi barang.';

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT `key`, `value` FROM settings WHERE `key` IN ('company_name')"
    );
    for (const row of rows) {
      if (row.key === 'company_name' && row.value) companyName = row.value;
    }
  } catch {
    // settings table may not exist yet
  }

  return {
    title: `${companyName} - Sistem Manajemen Aset Perbankan`,
    description,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
