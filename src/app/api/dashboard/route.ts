import pool from '@/lib/db';
import { NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';

export async function GET() {
    try {
        // Get low stock threshold from settings (default 5)
        let lowStockThreshold = 5;
        try {
            const [settingRows] = await pool.query<RowDataPacket[]>("SELECT `value` FROM settings WHERE `key` = 'low_stock_threshold'");
            if ((settingRows as RowDataPacket[]).length > 0) {
                lowStockThreshold = parseInt(settingRows[0].value) || 5;
            }
        } catch { /* settings table may not exist yet */ }

        // Total stok barang (sum of all item quantities)
        const [totalStokRows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(SUM(quantity), 0) as total FROM items');
        const totalStok = totalStokRows[0].total;
        // Total items count (for reports)
        const [totalItemsRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM items');
        const totalItems = totalItemsRows[0].count;

        // Total asset value (for reports)
        const [totalValueRows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(SUM(purchase_price * quantity), 0) as total FROM items');
        const totalValue = totalValueRows[0].total;

        // Barang masuk bulan ini
        const [barangMasukRows] = await pool.query<RowDataPacket[]>(
            "SELECT COALESCE(SUM(quantity), 0) as total FROM transactions WHERE type = 'masuk' AND YEAR(date) = YEAR(CURDATE()) AND MONTH(date) = MONTH(CURDATE())"
        );
        const barangMasuk = barangMasukRows[0].total;

        // Barang keluar bulan ini
        const [barangKeluarRows] = await pool.query<RowDataPacket[]>(
            "SELECT COALESCE(SUM(quantity), 0) as total FROM transactions WHERE type = 'keluar' AND YEAR(date) = YEAR(CURDATE()) AND MONTH(date) = MONTH(CURDATE())"
        );
        const barangKeluar = barangKeluarRows[0].total;

        // Stok rendah — items below threshold, with names
        const [lowStockItems] = await pool.query(
            'SELECT id, code, name, quantity, unit FROM items WHERE quantity < ? ORDER BY quantity ASC LIMIT 10',
            [lowStockThreshold]
        );
        const [lowStockCountRows] = await pool.query<RowDataPacket[]>(
            'SELECT COUNT(*) as count FROM items WHERE quantity < ?',
            [lowStockThreshold]
        );
        const lowStockCount = lowStockCountRows[0].count;

        // Items by condition
        const [conditionRows] = await pool.query('SELECT `condition`, COUNT(*) as count FROM items GROUP BY `condition`');

        // Items by category
        const [categoryRows] = await pool.query(
            `SELECT c.name, COUNT(i.id) as count, COALESCE(SUM(i.quantity), 0) as total_qty 
       FROM categories c 
       LEFT JOIN items i ON c.id = i.category_id 
       GROUP BY c.id, c.name ORDER BY count DESC`
        );

        // Items by location
        const [locationRows] = await pool.query(
            `SELECT l.name, COUNT(i.id) as count, COALESCE(SUM(i.quantity), 0) as total_qty 
       FROM locations l 
       LEFT JOIN items i ON l.id = i.location_id 
       GROUP BY l.id, l.name ORDER BY count DESC`
        );

        // Recent transactions (last 10)
        const [recentTransactions] = await pool.query(
            `SELECT t.*, i.name as item_name, i.code as item_code 
       FROM transactions t 
       LEFT JOIN items i ON t.item_id = i.id 
       ORDER BY t.date DESC LIMIT 10`
        );

        // Transaction chart data — daily summary for last 7 days
        const [transactionChart] = await pool.query(
            `SELECT 
                DATE_FORMAT(d.date, '%d %b') as label,
                d.date,
                COALESCE(SUM(CASE WHEN t.type = 'masuk' THEN t.quantity ELSE 0 END), 0) as masuk,
                COALESCE(SUM(CASE WHEN t.type = 'keluar' THEN t.quantity ELSE 0 END), 0) as keluar
            FROM (
                SELECT CURDATE() - INTERVAL n DAY as date
                FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) numbers
            ) d
            LEFT JOIN transactions t ON DATE(t.date) = d.date
            GROUP BY d.date, label
            ORDER BY d.date ASC`
        );

        // Total categories & locations
        const [catCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM categories');
        const [locCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM locations');

        return NextResponse.json({
            totalStok,
            totalItems,
            totalQuantity: totalStok,
            totalValue,
            barangMasuk,
            barangKeluar,
            lowStockCount,
            lowStockItems,
            totalCategories: catCountRows[0].count,
            totalLocations: locCountRows[0].count,
            byCondition: conditionRows,
            byCategory: categoryRows,
            byLocation: locationRows,
            recentTransactions,
            transactionChart,
        });
    } catch (error) {
        console.error('GET /api/dashboard error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
