import pool from '@/lib/db';
import { NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';

export async function GET() {
    try {
        // Get low stock threshold from settings
        let lowStockThreshold = 5;
        try {
            const [settingRows] = await pool.query<RowDataPacket[]>("SELECT `value` FROM settings WHERE `key` = 'low_stock_threshold'");
            if ((settingRows as RowDataPacket[]).length > 0) {
                lowStockThreshold = parseInt(settingRows[0].value) || 5;
            }
        } catch { /* settings table may not exist yet */ }

        // Summary stats
        const [totalItemsRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM items');
        const [totalQtyRows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(SUM(quantity), 0) as total FROM items');
        const [totalValueRows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(SUM(purchase_price * quantity), 0) as total FROM items');
        const [lowStockRows] = await pool.query<RowDataPacket[]>(
            'SELECT COUNT(*) as count FROM items WHERE quantity < ?',
            [lowStockThreshold]
        );
        const [catCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM categories');
        const [locCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM locations');

        // By category
        const [byCategory] = await pool.query(
            `SELECT c.name, COUNT(i.id) as count, COALESCE(SUM(i.quantity), 0) as total_qty,
                    COALESCE(SUM(i.purchase_price * i.quantity), 0) as total_value
             FROM categories c LEFT JOIN items i ON c.id = i.category_id
             GROUP BY c.id, c.name ORDER BY count DESC`
        );

        // By location
        const [byLocation] = await pool.query(
            `SELECT l.name, l.type, COUNT(i.id) as count, COALESCE(SUM(i.quantity), 0) as total_qty,
                    COALESCE(SUM(i.purchase_price * i.quantity), 0) as total_value
             FROM locations l LEFT JOIN items i ON l.id = i.location_id
             GROUP BY l.id, l.name, l.type ORDER BY count DESC`
        );

        // By condition
        const [byCondition] = await pool.query(
            'SELECT `condition`, COUNT(*) as count, COALESCE(SUM(quantity), 0) as total_qty FROM items GROUP BY `condition`'
        );

        // All items with details (for full export)
        const [allItems] = await pool.query(
            `SELECT i.code, i.barcode, i.name, c.name as category_name, l.name as location_name,
                    i.quantity, i.unit, i.\`condition\`, i.purchase_price,
                    (i.purchase_price * i.quantity) as total_value,
                    i.purchase_date, i.description
             FROM items i
             LEFT JOIN categories c ON i.category_id = c.id
             LEFT JOIN locations l ON i.location_id = l.id
             ORDER BY i.code ASC`
        );

        return NextResponse.json({
            summary: {
                totalItems: totalItemsRows[0].count,
                totalQuantity: totalQtyRows[0].total,
                totalValue: totalValueRows[0].total,
                lowStockCount: lowStockRows[0].count,
                totalCategories: catCountRows[0].count,
                totalLocations: locCountRows[0].count,
            },
            byCategory,
            byLocation,
            byCondition,
            allItems,
        });
    } catch (error) {
        console.error('GET /api/reports error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
