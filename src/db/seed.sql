USE inventory_bank;

-- Seed Categories
INSERT INTO categories (name, description) VALUES
('Elektronik', 'Perangkat elektronik seperti komputer, printer, scanner'),
('Furniture', 'Meja, kursi, lemari, dan perabotan kantor'),
('ATM & Mesin', 'Mesin ATM, mesin hitung uang, dan perangkat perbankan'),
('Alat Tulis Kantor', 'Kertas, pulpen, tinta printer, dan perlengkapan kantor'),
('Keamanan', 'CCTV, brankas, alarm, dan perangkat keamanan'),
('Kendaraan', 'Mobil operasional dan kendaraan dinas'),
('Jaringan & IT', 'Router, switch, server, kabel jaringan');

-- Seed Locations
INSERT INTO `locations` (`id`, `name`, `address`, `type`, `phone`, `created_at`) VALUES
(1, 'Pasar Induk', NULL, 'kantor_kas', '021-5551234', '2026-02-11 02:06:38'),
(2, 'Panca Agung', 'Jl. Poros', 'kantor_kas', '022-4201234', '2026-02-11 02:06:38'),
(3, 'Bunyu', 'Jl. ', 'kantor_kas', '031-5341234', '2026-02-11 02:06:38'),
(4, 'Sekatak', 'Jl. Poros', 'kantor_kas', '021-8801234', '2026-02-11 02:06:38'),
(5, 'Kantor Pusat', NULL, 'kantor_pusat', '-', '2026-02-11 02:06:38'),
(6, 'Wonomulyo', NULL, 'kantor_kas', '0274-551234', '2026-02-11 02:06:38'),
(7, 'Long Beluah', NULL, 'kantor_kas', '024-8411234', '2026-02-11 02:06:38'),
(9, 'Tanjung Palas', NULL, 'kantor_kas', NULL, '2026-02-11 03:55:41');

-- Seed Items
INSERT INTO items (code, name, category_id, location_id, quantity, unit, `condition`, purchase_price, purchase_date, description) VALUES
('ELK-001', 'Komputer Desktop Dell OptiPlex', 1, 1, 25, 'unit', 'baik', 12000000, '2024-01-15', 'Komputer desktop untuk teller dan customer service'),
('ELK-002', 'Printer HP LaserJet Pro', 1, 1, 10, 'unit', 'baik', 5500000, '2024-02-20', 'Printer laser untuk cetak dokumen'),
('ELK-003', 'Scanner Epson DS-530', 1, 2, 5, 'unit', 'baik', 4200000, '2024-03-10', 'Scanner dokumen nasabah'),
('FRN-001', 'Meja Kerja Karyawan', 2, 1, 50, 'unit', 'baik', 2500000, '2023-06-01', 'Meja kerja standar kantor'),
('FRN-002', 'Kursi Ergonomis', 2, 1, 50, 'unit', 'baik', 3500000, '2023-06-01', 'Kursi ergonomis untuk karyawan'),
('FRN-003', 'Lemari Arsip Besi', 2, 2, 15, 'unit', 'rusak_ringan', 4000000, '2022-01-10', 'Lemari arsip untuk dokumen penting'),
('ATM-001', 'Mesin ATM NCR SelfServ', 3, 5, 2, 'unit', 'baik', 250000000, '2023-11-01', 'Mesin ATM untuk cabang dan offsite'),
('ATM-002', 'Mesin Hitung Uang Glory', 3, 1, 8, 'unit', 'baik', 35000000, '2024-01-20', 'Mesin hitung uang otomatis'),
('ATK-001', 'Kertas HVS A4 70gsm', 4, 1, 200, 'rim', 'baik', 55000, '2025-01-05', 'Kertas untuk kebutuhan cetak harian'),
('ATK-002', 'Tinta Printer HP 05A', 4, 1, 30, 'cartridge', 'baik', 850000, '2025-01-10', 'Cartridge tinta printer laser'),
('KMN-001', 'CCTV Hikvision 4MP', 5, 1, 32, 'unit', 'baik', 1500000, '2023-08-15', 'Kamera CCTV untuk keamanan gedung'),
('KMN-002', 'Brankas Chubb Safes', 5, 3, 3, 'unit', 'baik', 75000000, '2022-05-20', 'Brankas tahan api untuk penyimpanan uang'),
('KDR-001', 'Toyota Avanza 2024', 6, 1, 5, 'unit', 'baik', 250000000, '2024-04-01', 'Kendaraan operasional cabang'),
('NET-001', 'Cisco Router 2900', 7, 1, 4, 'unit', 'baik', 15000000, '2023-09-10', 'Router utama jaringan kantor'),
('NET-002', 'Server Dell PowerEdge R740', 7, 1, 2, 'unit', 'baik', 120000000, '2023-03-01', 'Server utama data center');

-- Seed Transactions
INSERT INTO transactions (item_id, type, quantity, notes, date) VALUES
(1, 'masuk', 25, 'Pengadaan awal komputer desktop', '2024-01-15'),
(2, 'masuk', 10, 'Pengadaan printer baru', '2024-02-20'),
(4, 'masuk', 50, 'Pengadaan meja kerja', '2023-06-01'),
(9, 'masuk', 200, 'Pembelian kertas bulanan', '2025-01-05'),
(1, 'keluar', 3, 'Distribusi ke Cabang Bandung', '2024-06-15'),
(9, 'keluar', 50, 'Penggunaan kertas bulan Januari', '2025-01-31'),
(7, 'masuk', 2, 'Pengadaan mesin ATM baru', '2023-11-01'),
(11, 'masuk', 32, 'Instalasi CCTV gedung kantor pusat', '2023-08-15');
