-- Banking Inventory Management Database Schema
CREATE DATABASE IF NOT EXISTS inventory_bank;
USE inventory_bank;

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Locations / Branches table
CREATE TABLE IF NOT EXISTS locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  address TEXT,
  type ENUM('kantor_pusat', 'kantor_cabang', 'kantor_kas', 'atm') DEFAULT 'kantor_cabang',
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Items table
CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  barcode VARCHAR(100) UNIQUE,
  name VARCHAR(200) NOT NULL,
  category_id INT,
  location_id INT,
  quantity INT DEFAULT 0,
  unit VARCHAR(50) DEFAULT 'unit',
  `condition` ENUM('baik', 'rusak_ringan', 'rusak_berat', 'dalam_perbaikan') DEFAULT 'baik',
  purchase_price DECIMAL(15, 2) DEFAULT 0,
  purchase_date DATE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT NOT NULL,
  type ENUM('masuk', 'keluar', 'pindah', 'hapus') NOT NULL,
  quantity INT NOT NULL,
  notes TEXT,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Settings table (key-value store)
CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT,
  `label` VARCHAR(200),
  `group` VARCHAR(50),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Default settings
INSERT IGNORE INTO settings (`key`, `value`, `label`, `group`) VALUES
('company_name', 'BankInventory', 'Nama Perusahaan', 'company'),
('company_address', 'Jl. Sudirman No. 1, Jakarta', 'Alamat', 'company'),
('company_phone', '(021) 123-4567', 'Telepon', 'company'),
('company_email', 'admin@bankinventory.com', 'Email', 'company'),
('low_stock_threshold', '5', 'Batas Stok Rendah', 'stock'),
('default_unit', 'unit', 'Satuan Default', 'stock'),
('currency', 'IDR', 'Mata Uang', 'general'),
('report_title', 'Laporan Inventory Barang Perbankan', 'Judul Laporan', 'report'),
('report_footer', 'Dokumen ini digenerate otomatis oleh sistem BankInventory', 'Footer Laporan', 'report'),
('items_per_page', '25', 'Item per Halaman', 'general'),
('date_format', 'id-ID', 'Format Tanggal', 'general');
